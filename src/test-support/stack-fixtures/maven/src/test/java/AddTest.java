public class AddTest {
    public static void main(String[] args) {
        if (Add.add(1, 2) != 3) {
            throw new AssertionError();
        }
    }
}
